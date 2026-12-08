import {
  ArrowLeft, ArrowRight, Bell, BookOpen, Bookmark, Check, Code2, Hash, Heart, House, Link2, LockKeyhole, LogOut,
  MessageCircle, MoreHorizontal, Plus, Search, Terminal, Users, X,
} from 'lucide-react'
import { useEffect, useLayoutEffect, useRef, useState, type FormEvent, type MouseEvent, type ReactNode } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource-variable/inter'
import 'highlight.js/styles/github-dark.css'
import { json, message, readSession, request, type Member, type Notice, type Post, type Session, type Topic } from './api'
import { Composer } from './Composer'
import { Comments } from './Comments'
import { Avatar, Body, copyText, dateLabel, previewText } from './Content'
import { NoticeCenter } from './NoticeCenter'
import { PostImages } from './PostImages'
import './style.css'

type Navigate = (path: string) => void

function NavLink({ path, go, className, children, current }: {
  path: string; go: Navigate; className?: string; children: ReactNode; current?: boolean
}) {
  function follow(event: MouseEvent<HTMLAnchorElement>) {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return
    event.preventDefault()
    go(path)
  }
  return <a className={className} href={path} onClick={follow} aria-current={current ? 'page' : undefined}>{children}</a>
}

function Brand() {
  return <span className="brand"><span className="brand-mark"><Code2 size={23} strokeWidth={2.2} aria-hidden="true"/></span>Share<span className="brand-accent">Hub</span></span>
}

function WorkspaceHeading({ title, subtitle, actions }: { title: string; subtitle?: string; actions?: ReactNode }) {
  return <header className="feed-heading">
    <div className="heading-content">
      <div className="workspace-name">研发工作区</div>
      <h1>{title}</h1>
      {subtitle && <p>{subtitle}</p>}
    </div>
    <div className="workspace-art" aria-hidden="true"><span><Terminal size={26} strokeWidth={1.6}/></span></div>
    {actions}
  </header>
}

function Login({ demo, accepted }: { demo: boolean; accepted: (value: Session) => void }) {
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  async function signIn(name: string, secret: string) {
    if (busy) return
    setBusy(true)
    setError('')
    try {
      await request('/login', { method: 'POST', body: new URLSearchParams({ username: name, password: secret }) })
      accepted(await readSession())
    } catch (caught) {
      setError(message(caught))
    } finally {
      setBusy(false)
    }
  }

  return <main className="login-layout">
    <section className="login-card surface">
      <header className="login-heading"><Brand /><h1>登录研发工作区</h1></header>
      <form onSubmit={event => { event.preventDefault(); void signIn(username, password) }}>
        <label>账号 <input required autoComplete="username" value={username} onChange={event => setUsername(event.target.value)} /></label>
        <label>密码 <input required type="password" autoComplete="current-password" value={password} onChange={event => setPassword(event.target.value)} /></label>
        {error && <p role="alert" className="error">{error}</p>}
        <button className="primary" disabled={busy}>{busy ? '正在登录…' : '登录'} <ArrowRight size={17} aria-hidden="true"/></button>
        {demo && <button type="button" className="secondary" disabled={busy} onClick={() => void signIn('demo', 'ShareHub123!')}>使用演示账号</button>}
      </form>
    </section>
  </main>
}

function Entry({ post, viewer, go, onUpdate, onRemove, full = false, filter }: {
  post: Post; viewer: Member; go: Navigate; onUpdate: (post: Post, edited?: boolean) => void
  onRemove: () => void; full?: boolean; filter: (name: string) => void
}) {
  const [editing, setEditing] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [copied, setCopied] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [expanded, setExpanded] = useState(false)
  const path = '/posts/' + post.id
  const preview = full ? post.body : previewText(post.body)
  const text = expanded ? post.body : preview
  const own = post.author.id === viewer.id
  const saved = post.favoriteId != null

  async function like() {
    setBusy(true)
    setError('')
    try { onUpdate(await request<Post>(path + '/like', json('PUT', { liked: !post.liked }))) }
    catch (caught) { setError(message(caught)) }
    finally { setBusy(false) }
  }

  async function favorite() {
    setBusy(true)
    setError('')
    try { onUpdate(await request<Post>(path + '/favorite', json('PUT', { saved: !saved }))) }
    catch (caught) { setError(message(caught)) }
    finally { setBusy(false) }
  }

  async function remove() {
    setBusy(true)
    setError('')
    try { await request(path, { method: 'DELETE' }); onRemove() }
    catch (caught) { setError(message(caught)) }
    finally { setBusy(false) }
  }

  async function copyLink() {
    setError('')
    try {
      await copyText(new URL(path, window.location.origin).href)
      setCopied(true)
    } catch {
      setError('复制失败，请从详情页地址栏复制链接')
    }
  }

  if (editing) return <Composer viewer={viewer} post={post} onSave={saved => { onUpdate(saved, true); setEditing(false) }} onCancel={() => setEditing(false)} />

  return <article className="surface entry" id={full ? undefined : `feed-post-${post.id}`}>
    <header className="entry-header">
      <Avatar member={post.author} />
      <div className="author">
        <strong>{post.author.name}</strong>
        <span>{post.author.team}<span className="dot">·</span><time dateTime={post.publishedAt} title={new Date(post.publishedAt).toLocaleString('zh-CN')}>{dateLabel(post.publishedAt)}</time></span>
      </div>
      {(own || viewer.admin) && <details className="entry-menu">
        <summary className="icon-button" aria-label="动态操作"><MoreHorizontal size={22}/></summary>
        <div className="menu">
          {own && <button onClick={() => setEditing(true)}>编辑动态</button>}
          <button className="danger-text" onClick={event => {
            event.currentTarget.closest('details')?.removeAttribute('open')
            setConfirmDelete(true)
          }}>删除动态</button>
        </div>
      </details>}
    </header>
    {post.title && (full ? <h1>{post.title}</h1> : <h2><NavLink path={path} go={go}>{post.title}</NavLink></h2>)}
    {text && <Body text={text} preview={!full} />}
    {preview !== post.body && <button type="button" className="read-more" aria-expanded={expanded} onClick={() => setExpanded(value => !value)}>
      {expanded ? '收起正文' : '展开正文'}
    </button>}
    {post.images.length > 0 && <PostImages images={post.images} full={full} />}
    {post.tags.length > 0 && <div className="chips">{post.tags.map(tag => <button className="chip" key={tag} onClick={() => filter(tag)}># {tag}</button>)}</div>}
    {error && <p className="error" role="alert">{error}</p>}
    {confirmDelete && <div className="delete-confirm">
      <span>确认删除这条动态？</span><div className="actions">
        <button className="plain" disabled={busy} onClick={() => setConfirmDelete(false)}>取消</button>
        <button className="danger" disabled={busy} onClick={() => void remove()}>删除</button>
      </div>
    </div>}
    <footer className="entry-footer">
      <button className={`entry-action ${post.liked ? 'liked' : ''}`} disabled={busy} aria-pressed={post.liked}
        aria-label={`点赞 ${post.likes}`} onClick={() => void like()}><Heart size={17}/> {post.likes}</button>
      <NavLink path={full ? path + '#comments' : path} go={go} className="entry-action"><MessageCircle size={17}/> <span>{post.replies} 条评论</span></NavLink>
      <button className={`entry-action favorite-action ${saved ? 'saved' : ''}`} disabled={busy} aria-pressed={saved}
        onClick={() => void favorite()}><Bookmark size={17} /> <span>{saved ? '已收藏' : '收藏'}</span></button>
      <button className="entry-action share-link" onClick={() => void copyLink()}>
        {copied ? <Check size={17}/> : <Link2 size={17}/>} <span aria-live="polite">{copied ? '链接已复制' : '分享链接'}</span>
      </button>
    </footer>
  </article>
}

function Members() {
  const [members, setMembers] = useState<Member[]>([])
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [created, setCreated] = useState('')
  useEffect(() => {
    request<Member[]>('/members').then(setMembers).catch(caught => setError(message(caught)))
  }, [])

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = event.currentTarget
    setError('')
    setCreated('')
    setBusy(true)
    try {
      const member = await request<Member>('/members', json('POST', Object.fromEntries(new FormData(form))))
      setMembers(previous => [...previous, member])
      setCreated(`已为 ${member.name} 开通账号`)
      form.reset()
    } catch (caught) {
      setError(message(caught))
    } finally {
      setBusy(false)
    }
  }

  return <>
    <WorkspaceHeading title="成员管理" />
    <section className="surface members">
      <h2>开通研发账号</h2>
      <form onSubmit={submit}>
        <label>姓名<input name="name" required maxLength={60} /></label>
        <label>团队<input name="team" placeholder="研发部" maxLength={60} /></label>
        <label>账号<input name="username" required autoComplete="off" pattern="[a-z0-9._\-]{3,40}" title="3 到 40 个小写字母、数字或 ._-" /></label>
        <label>初始密码<input type="password" name="password" required minLength={12} autoComplete="new-password" /></label>
        <button className="primary" disabled={busy}>创建账号</button>
      </form>
      {error && <p className="error" role="alert">{error}</p>}
      {created && <p role="status">{created}</p>}
    </section>
    <section className="surface members">
      <h2>已开通的成员</h2>
      {members.map(member => <div key={member.id} className="member-row"><Avatar member={member} size="small"/>
        <strong>{member.name}</strong><span className="muted">{member.team}{member.admin ? ' · 管理员' : ''}</span></div>)}
    </section>
  </>
}

type FeedCursor = { before: number; beforeRank?: number }
type FeedPosition = { scroll: number; anchor?: { id: string; offset: number } }
type FeedSnapshot = FeedPosition & { route: string; items: Post[]; cursor: FeedCursor | null }

const postPath = /^\/posts\/(\d+)$/
const currentPath = () => window.location.pathname + window.location.search + window.location.hash

function TopicList({ topics, selected, error, onSelect }: {
  topics: Topic[]; selected: string; error: string; onSelect: (name: string) => void
}) {
  return topics.length > 0 ? <ul>{topics.map(topic => {
    const active = selected.toLowerCase() === topic.name.toLowerCase()
    return <li key={topic.id}>
      <button className={active ? 'selected' : ''} aria-pressed={active} onClick={() => onSelect(topic.name)}>
        <span><span className="hash">#</span> {topic.name}</span><span className="topic-count" title={`${topic.count} 条分享`}>{topic.count}</span>
      </button>
    </li>
  })}</ul> : <p className="muted">{error || '还没有话题'}</p>
}

function Workspace({ viewer, signOut }: { viewer: Member; signOut: () => void }) {
  const [location, setLocation] = useState(currentPath)
  const [items, setItems] = useState<Post[] | null>(null)
  const [detail, setDetail] = useState<Post | null>(null)
  const [topics, setTopics] = useState<Topic[]>([])
  const [error, setError] = useState('')
  const [topicError, setTopicError] = useState('')
  const [topicRefresh, setTopicRefresh] = useState(0)
  const [search, setSearch] = useState('')
  const [refresh, setRefresh] = useState(0)
  const [loadingMore, setLoadingMore] = useState(false)
  const [cursor, setCursor] = useState<FeedCursor | null>(null)
  const [composeOpen, setComposeOpen] = useState(false)
  const [unread, setUnread] = useState(0)
  const [noticeRefresh, setNoticeRefresh] = useState(0)
  const savedFeed = useRef<FeedSnapshot | null>(null)
  const restoreScroll = useRef<FeedPosition | null>(null)
  const restoreRoute = useRef<string | null>(null)
  const moreRequest = useRef<AbortController | null>(null)
  const composeButton = useRef<HTMLButtonElement>(null)
  const mobileTopics = useRef<HTMLDetailsElement>(null)
  const index = new URL(location, window.location.origin)
  const route = index.pathname + index.search
  const mine = index.pathname === '/mine'
  const favorites = index.pathname === '/favorites'
  const members = index.pathname === '/members' && viewer.admin
  const notices = index.pathname === '/notifications'
  const postId = index.pathname.match(postPath)?.[1]
  const commentId = index.hash.match(/^#comment-(\d+)$/)?.[1]
  const backRoute: string = postId && typeof window.history.state?.sharehubFrom === 'string' ? window.history.state.sharehubFrom : '/'
  const tag = index.searchParams.get('tag') ?? ''
  const q = index.searchParams.get('q') ?? ''
  const isFeed = !members && !notices && !postId
  const showComposer = isFeed && !mine && !favorites && !q && !tag
  const feedPath = '/posts?' + new URLSearchParams({ tag, q, mine: String(mine), favorites: String(favorites) })

  function showLocation(path: string, returning = false) {
    const next = new URL(path, window.location.origin)
    const nextRoute = next.pathname + next.search
    if (nextRoute !== route) {
      moreRequest.current?.abort()
      moreRequest.current = null
      setLoadingMore(false)
      const saved = returning && savedFeed.current?.route === nextRoute ? savedFeed.current : null
      if (returning) savedFeed.current = null
      restoreRoute.current = saved?.route ?? null
      restoreScroll.current = saved
      setItems(saved?.items ?? null)
      setCursor(saved?.cursor ?? null)
      setDetail(null)
      setError('')
      if (!saved) window.scrollTo(0, 0)
    }
    setLocation(path)
  }

  function go(path: string) {
    if (currentPath() === path) {
      if (!index.hash) window.scrollTo(0, 0)
      else document.getElementById(index.hash.slice(1))?.scrollIntoView({ behavior: 'instant' })
      return
    }
    const next = new URL(path, window.location.origin)
    const nextRoute = next.pathname + next.search
    const nextPost = next.pathname.match(postPath)?.[1]
    if (postId && nextRoute === route) {
      window.history.replaceState(window.history.state, '', path)
    } else if (nextPost && !postId && !members) {
      const card = document.getElementById(`feed-post-${nextPost}`)
      const anchor = card ? { id: card.id, offset: card.getBoundingClientRect().top } : undefined
      savedFeed.current = items && !notices ? { route, items, cursor, scroll: window.scrollY, anchor } : null
      window.history.pushState({ sharehubFrom: route }, '', path)
    } else {
      savedFeed.current = null
      window.history.pushState(null, '', path)
    }
    showLocation(path)
  }

  function backToList() {
    if (window.history.state?.sharehubFrom) window.history.back()
    else go('/')
  }

  useEffect(() => {
    const previous = window.history.scrollRestoration
    window.history.scrollRestoration = 'manual'
    return () => { window.history.scrollRestoration = previous; moreRequest.current?.abort() }
  }, [])

  useEffect(() => {
    function back() {
      showLocation(currentPath(), Boolean(postId))
    }
    window.addEventListener('popstate', back)
    return () => window.removeEventListener('popstate', back)
  }, [route, postId])

  useLayoutEffect(() => {
    const position = restoreScroll.current
    if (!position || !items) return
    const anchor = position.anchor && document.getElementById(position.anchor.id)
    const scroll = anchor && position.anchor ? window.scrollY + anchor.getBoundingClientRect().top - position.anchor.offset : position.scroll
    window.scrollTo(0, scroll)
    restoreScroll.current = null
  }, [route, items])

  useEffect(() => { setSearch(q) }, [q])

  function nextCursor(list: Post[]) {
    if (list.length < 15) return null
    const last = list.at(-1)!
    const before = favorites ? last.favoriteId : last.id
    return before === null ? null : { before, beforeRank: last.searchRank ?? undefined }
  }
  useEffect(() => {
    if (members || notices) return
    if (restoreRoute.current === route) {
      restoreRoute.current = null
      return
    }
    const controller = new AbortController()
    if (postId) {
      request<Post>('/posts/' + postId, { signal: controller.signal }).then(post => {
        if (!controller.signal.aborted) setDetail(post)
      })
        .catch(caught => { if (!controller.signal.aborted) setError(message(caught)) })
    } else {
      request<Post[]>(feedPath, { signal: controller.signal }).then(list => {
        if (!controller.signal.aborted) { setItems(list); setCursor(nextCursor(list)) }
      })
        .catch(caught => { if (!controller.signal.aborted) setError(message(caught)) })
    }
    return () => controller.abort()
  }, [route, feedPath, postId, members, notices, refresh])

  useEffect(() => {
    request<Topic[]>('/topics').then(value => { setTopics(value); setTopicError('') })
      .catch(caught => setTopicError(message(caught)))
  }, [refresh, topicRefresh])

  useEffect(() => {
    if (detail && index.hash === '#comments') document.getElementById('comments')?.scrollIntoView()
  }, [detail?.id, index.hash])

  useEffect(() => {
    let active: AbortController | undefined
    function checkUnread() {
      if (document.visibilityState === 'hidden') return
      active?.abort()
      const controller = new AbortController()
      active = controller
      request<{ unread: number }>('/notifications/unread', { signal: controller.signal })
        .then(value => { if (!controller.signal.aborted) setUnread(value.unread) })
        .catch(() => { /* Retry when the window returns to focus or the timer fires. */ })
    }
    checkUnread()
    const timer = window.setInterval(checkUnread, 30_000)
    document.addEventListener('visibilitychange', checkUnread)
    window.addEventListener('focus', checkUnread)
    return () => {
      active?.abort()
      window.clearInterval(timer)
      document.removeEventListener('visibilitychange', checkUnread)
      window.removeEventListener('focus', checkUnread)
    }
  }, [notices, noticeRefresh])

  function openNotice(item: Notice, path: string) {
    go(path)
    if (item.read) return
    void request(`/notifications/${item.id}/read`, { method: 'PUT' })
      .then(() => setNoticeRefresh(value => value + 1))
      .catch(() => { /* The notice remains unread and can be opened again. */ })
  }

  function filter(name: string) { go('/?' + new URLSearchParams({ tag: name })) }
  function update(post: Post, edited = false) {
    if (window.location.pathname + window.location.search !== route) return
    setItems(previous => previous?.flatMap(item => {
      if (item.id !== post.id) return [item]
      const matchesTag = !tag || post.tags.some(value => value.toLowerCase() === tag.toLowerCase())
      if (!matchesTag || (favorites && post.favoriteId == null)) return []
      return [{ ...post, searchRank: item.searchRank }]
    }) ?? null)
    if (savedFeed.current) {
      if (edited) savedFeed.current = null
      else if (savedFeed.current.route.split('?')[0] !== '/favorites' || post.favoriteId !== null) {
        savedFeed.current.items = savedFeed.current.items.map(item => item.id === post.id ? { ...post, searchRank: item.searchRank } : item)
      } else {
        savedFeed.current.items = savedFeed.current.items.filter(item => item.id !== post.id)
      }
    }
    if (postId) setDetail(post)
    if (edited) {
      setTopicRefresh(value => value + 1)
      if (q) setRefresh(value => value + 1)
    }
  }

  function focusComposer() {
    if (route !== '/') go('/')
    setComposeOpen(true)
    requestAnimationFrame(() => document.getElementById('share-body')?.focus())
  }

  async function loadMore() {
    if (!cursor || moreRequest.current) return
    const controller = new AbortController()
    moreRequest.current = controller
    setLoadingMore(true)
    setError('')
    try {
      const params = new URLSearchParams({ before: String(cursor.before) })
      if (cursor.beforeRank !== undefined) params.set('beforeRank', String(cursor.beforeRank))
      const list = await request<Post[]>(`${feedPath}&${params}`, { signal: controller.signal })
      if (controller.signal.aborted) return
      setItems(previous => [...previous ?? [], ...list.filter(post => !previous?.some(item => item.id === post.id))])
      setCursor(nextCursor(list))
    } catch (caught) {
      if (!controller.signal.aborted) setError(message(caught))
    } finally {
      if (moreRequest.current === controller) { moreRequest.current = null; setLoadingMore(false) }
    }
  }

  return <>
    <header className="topbar">
      <a className="skip-link" href="#main">跳到主要内容</a>
      <div className="topbar-inner">
        <NavLink path="/" go={go} className="brand-link"><Brand /></NavLink>
        <form className="search" role="search" onSubmit={event => {
          event.preventDefault()
          go(search.trim() ? '/?' + new URLSearchParams({ q: search.trim() }) : '/')
        }}>
          <Search size={18} aria-hidden="true" />
          <input value={search} onChange={event => setSearch(event.target.value)} placeholder="搜索动态…" aria-label="搜索动态" maxLength={500}/>
          {search && <button type="button" className="icon-button" aria-label="清空搜索" onClick={() => { setSearch(''); if (q) go('/') }}><X size={15}/></button>}
        </form>
        <div className="top-actions">
          <NavLink path="/notifications" go={path => {
            if (notices) setNoticeRefresh(value => value + 1)
            go(path)
          }} className="icon-button notice-link" current={notices}>
            <Bell size={20} aria-hidden="true"/>
            <span className="sr-only">提醒{unread > 0 ? `，${unread} 条未读` : ''}</span>
            {unread > 0 && <span className="notice-badge" aria-hidden="true">{unread > 99 ? '99+' : unread}</span>}
          </NavLink>
          <button className="top-account" onClick={signOut} aria-label="退出登录" title="退出登录">
            <Avatar member={viewer} size="small"/><span>{viewer.name}</span><LogOut size={16}/>
          </button>
        </div>
      </div>
    </header>
    <div className="layout">
      <aside className="left-rail">
        <nav aria-label="工作区导航" className="navigation">
          <NavLink path="/" go={go} className={`nav-item ${!mine && !favorites && !postId && !members && !notices ? 'active' : ''}`} current={index.pathname === '/' && !q && !tag}><House size={19}/> <span>最新动态</span></NavLink>
          <NavLink path="/mine" go={go} className={`nav-item ${mine ? 'active' : ''}`} current={mine}><BookOpen size={18}/> <span>我的分享</span></NavLink>
          <NavLink path="/favorites" go={go} className={`nav-item ${favorites ? 'active' : ''}`} current={favorites}><Bookmark size={18}/> <span>我的收藏</span></NavLink>
          {viewer.admin && <NavLink path="/members" go={go} className={`nav-item ${members ? 'active' : ''}`} current={members}><Users size={19}/> <span>成员管理</span></NavLink>}
        </nav>
        <button className="primary rail-compose" ref={composeButton} onClick={focusComposer}><Plus size={20}/> 写分享</button>
      </aside>

      <main className="main-pane" id="main" tabIndex={-1}>
        {members ? <Members /> : notices ? <>
          <WorkspaceHeading title="提醒" />
          <NoticeCenter key={noticeRefresh} onOpen={openNotice} />
        </> : postId ? <>
          <NavLink path={backRoute} go={backToList} className="back"><ArrowLeft size={17}/>
            {backRoute === '/notifications' ? '返回提醒' : backRoute.includes('q=') ? '返回搜索结果'
              : backRoute.includes('tag=') ? '返回话题' : backRoute === '/favorites' ? '返回收藏'
                : backRoute === '/mine' ? '返回我的分享' : '返回动态'}
          </NavLink>
          {detail && <><Entry key={detail.id} post={detail} viewer={viewer} go={go} full filter={filter}
            onUpdate={update} onRemove={() => { go('/'); setRefresh(value => value + 1) }} />
            <Comments key={detail.id} post={detail} viewer={viewer} focusId={commentId ? Number(commentId) : undefined} onReply={total => {
              setDetail(previous => previous?.id === detail.id ? { ...previous, replies: total } : previous)
              if (savedFeed.current) savedFeed.current.items = savedFeed.current.items.map(item => item.id === detail.id ? { ...item, replies: total } : item)
            }} /></>}
        </> : <>
          <WorkspaceHeading
            title={q ? '搜索结果' : mine ? '我的分享' : favorites ? '我的收藏' : '最新动态'}
            subtitle={q ? `关键词「${q}」` : undefined}
            actions={!mine && !favorites && <details className="mobile-topics" ref={mobileTopics} onKeyDown={event => {
              if (event.key !== 'Escape' || !event.currentTarget.open) return
              event.currentTarget.open = false
              event.currentTarget.querySelector('summary')?.focus()
            }}>
              <summary className="secondary"><Hash size={16} aria-hidden="true"/> 话题</summary>
              <div className="surface topic-popover">
                <TopicList topics={topics} selected={tag} error={topicError} onSelect={name => {
                  if (mobileTopics.current) {
                    mobileTopics.current.open = false
                    mobileTopics.current.querySelector('summary')?.focus({ preventScroll: true })
                  }
                  filter(name)
                }} />
              </div>
            </details>}
          />
        </>}
        <div hidden={!showComposer} className={`home-composer${composeOpen ? ' is-open' : ''}`}>
          <div className="mobile-compose-tools">
            <button type="button" className="plain" aria-label="收起编辑" onClick={() => {
              setComposeOpen(false)
              composeButton.current?.focus()
            }}><X size={16}/> 收起</button>
          </div>
          <Composer viewer={viewer} onSave={post => {
            setComposeOpen(false)
            setTopicRefresh(value => value + 1)
            if (window.location.pathname + window.location.search !== '/') return
            setItems(previous => previous?.some(item => item.id === post.id) ? previous : [post, ...previous ?? []])
            setRefresh(value => value + 1)
            composeButton.current?.focus({ preventScroll: true })
          }} />
        </div>
        {isFeed && <>
          {tag && <div className="feed-filters">
            <NavLink path={q ? '/?' + new URLSearchParams({ q }) : '/'} go={go} className="chip clear-topic">
              # {tag} <X size={14} aria-hidden="true"/><span className="sr-only">清除话题筛选</span>
            </NavLink>
          </div>}
          {q && <NavLink path="/" go={go} className="back"><ArrowLeft size={17}/> 返回最新动态</NavLink>}
          {items?.length === 0 && !cursor && !error && <section className="surface empty">
            <BookOpen size={26}/><p>{q || tag ? '没有找到匹配的分享' : favorites ? '还没有收藏' : '还没有分享'}</p>
          </section>}
          {items?.map(post => <Entry key={post.id} post={post} viewer={viewer} go={go} filter={filter} onUpdate={update}
            onRemove={() => { setItems(previous => previous?.filter(item => item.id !== post.id) ?? null); setRefresh(value => value + 1) }} />)}
          {cursor && <button className="secondary load-more" disabled={loadingMore} onClick={() => void loadMore()}>{loadingMore ? '加载中' : '加载更多'}</button>}
        </>}
        {error && <div className="surface async-state"><p className="error" role="alert">{error}</p><button className="secondary" onClick={() => { setError(''); setRefresh(value => value + 1) }}>重试</button></div>}
        {!error && !members && !notices && !(postId ? detail : items) && <p role="status" className="async-state muted">正在加载动态…</p>}
      </main>

      <aside className="right-rail">
        <section className="surface topics">
          <h2><span className="topic-icon"><Hash size={17}/></span> 话题</h2>
          <TopicList topics={topics} selected={tag} error={topicError} onSelect={filter} />
        </section>
        <div className="internal"><LockKeyhole size={14} aria-hidden="true"/> 仅研发工作区成员可见</div>
      </aside>
    </div>
  </>
}

function App() {
  const [session, setSession] = useState<Session>()
  const [error, setError] = useState('')

  async function load() {
    setError('')
    try { setSession(await readSession()) }
    catch (caught) { setError(message(caught)) }
  }

  useEffect(() => {
    void load()
    const expired = () => void load()
    window.addEventListener('sharehub:expired', expired)
    return () => window.removeEventListener('sharehub:expired', expired)
  }, [])

  async function signOut() {
    try {
      await request('/logout', { method: 'POST' })
      setSession(await readSession())
    } catch (caught) {
      setError(message(caught))
    }
  }

  if (error) return <main className="login-layout"><section className="surface login-card"><Brand/><p className="error" role="alert">{error}</p><button className="primary" onClick={() => void load()}>重试</button></section></main>
  if (!session) return <main className="login-layout"><p role="status" className="muted">正在连接工作区…</p></main>
  if (!session.user) return <Login demo={session.demo} accepted={setSession} />
  return <Workspace key={session.user.id} viewer={session.user} signOut={() => void signOut()} />
}

createRoot(document.getElementById('root')!).render(<App />)
