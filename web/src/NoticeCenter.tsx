import { Bell } from 'lucide-react'
import { useEffect, useState, type MouseEvent } from 'react'
import { message, request, type Notice } from './api'
import { Avatar, dateLabel } from './Content'

type Page = { items: Notice[]; next: number | null }

export function NoticeCenter({ onOpen }: { onOpen: (item: Notice, path: string) => void }) {
  const [page, setPage] = useState<Page>()
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [retry, setRetry] = useState(0)

  useEffect(() => {
    const controller = new AbortController()
    request<Page>('/notifications', { signal: controller.signal }).then(setPage)
      .catch(caught => { if (!controller.signal.aborted) setError(message(caught)) })
    return () => controller.abort()
  }, [retry])

  async function loadMore() {
    if (!page?.next || loading) return
    setLoading(true)
    setError('')
    try {
      const next = await request<Page>(`/notifications?before=${page.next}`)
      setPage({ items: [...page.items, ...next.items], next: next.next })
    } catch (caught) {
      setError(message(caught))
    } finally {
      setLoading(false)
    }
  }

  function follow(event: MouseEvent<HTMLAnchorElement>, item: Notice, path: string) {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return
    event.preventDefault()
    onOpen(item, path)
  }

  if (!page && !error) return <p className="async-state muted" role="status">正在加载提醒…</p>

  return <>
    {page?.items.length === 0 && <div className="surface empty"><Bell size={24} aria-hidden="true"/><p>还没有提醒</p></div>}
    {page && page.items.length > 0 && <ul className="surface notice-list">
      {page.items.map(item => {
        const path = `/posts/${item.postId}#comment-${item.id}`
        return <li key={item.id}>
          <a href={path} onClick={event => follow(event, item, path)} className={`notice${item.read ? '' : ' unread'}`}>
            <Avatar member={item.actor} size="small"/>
            <div className="notice-text">
              <p><strong>{item.actor.name}</strong> {item.reply ? '回复了你' : '评论了你的分享'}
                {item.postTitle && <span>「{item.postTitle}」</span>}</p>
              <p className="muted notice-snippet">{item.body}</p>
              <time dateTime={item.publishedAt}>{dateLabel(item.publishedAt)}</time>
            </div>
            {!item.read && <><span className="notice-dot" aria-hidden="true"/><span className="sr-only">未读</span></>}
          </a>
        </li>
      })}
    </ul>}
    {error && <div className="surface async-state"><p className="error" role="alert">{error}</p>
      <button className="secondary" onClick={() => {
        if (page) void loadMore()
        else { setError(''); setRetry(value => value + 1) }
      }}>重试</button>
    </div>}
    {page?.next && !error && <button className="secondary load-more" disabled={loading} onClick={() => void loadMore()}>
      {loading ? '正在加载…' : '加载更多提醒'}
    </button>}
  </>
}
