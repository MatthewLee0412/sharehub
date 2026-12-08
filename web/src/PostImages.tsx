import { ChevronLeft, ChevronRight, X } from 'lucide-react'
import { useLayoutEffect, useRef, useState } from 'react'

export function PostImages({ images, full }: { images: string[]; full: boolean }) {
  const [active, setActive] = useState<number | null>(null)
  const dialog = useRef<HTMLDialogElement>(null)

  useLayoutEffect(() => {
    if (active !== null && dialog.current && !dialog.current.open) dialog.current.showModal()
  }, [active])

  function move(by: number) {
    setActive(index => index === null ? null : (index + by + images.length) % images.length)
  }

  return <>
    <div className={`entry-images${images.length === 1 ? ' single' : ''}${full ? ' full-images' : ''}`}>
      {images.map((name, index) => <button type="button" key={name} aria-label={`放大第 ${index + 1} 张图片`}
        onClick={() => setActive(index)}>
        <img src={`/api/media/${name}`} loading="lazy" alt="" />
      </button>)}
    </div>
    <dialog ref={dialog} className="image-dialog" aria-label="分享图片预览" onClose={() => setActive(null)}
      onClick={event => { if (event.target === event.currentTarget) dialog.current?.close() }}
      onKeyDown={event => {
        if (images.length < 2) return
        if (event.key === 'ArrowLeft') move(-1)
        if (event.key === 'ArrowRight') move(1)
      }}>
      {active !== null && <div className="image-viewer">
        <header className="image-viewer-bar">
          <span aria-live="polite">第 {active + 1} 张，共 {images.length} 张</span>
          <button type="button" className="icon-button" aria-label="关闭图片预览" onClick={() => dialog.current?.close()}><X size={21}/></button>
        </header>
        <img src={`/api/media/${images[active]}`} alt={`分享图片 ${active + 1}`} />
        {images.length > 1 && <div className="image-viewer-controls">
          <button type="button" className="icon-button" aria-label="上一张图片" onClick={() => move(-1)}><ChevronLeft size={22}/></button>
          <button type="button" className="icon-button" aria-label="下一张图片" onClick={() => move(1)}><ChevronRight size={22}/></button>
        </div>}
      </div>}
    </dialog>
  </>
}
