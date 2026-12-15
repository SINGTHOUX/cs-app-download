import { useRef, useState } from 'react'
import useI18n from '@/hooks/useI18n'
import { publicUrl } from '@/utils/format'

// ภาพหน้าจอแอปในกรอบโทรศัพท์ กดแล้วขยายดูได้ (เลื่อนซ้าย/ขวาด้วยปุ่มหรือคีย์ลูกศร)
function AppPreview({ screenshots }) {
  const { t, localize } = useI18n()
  const dialogRef = useRef(null)
  const [index, setIndex] = useState(0)

  if (!screenshots?.length) return null

  const count = screenshots.length
  const current = screenshots[index]
  const caption = (shot) => localize(shot.caption)

  const open = (i) => {
    setIndex(i)
    dialogRef.current?.showModal()
  }
  const close = () => dialogRef.current?.close()
  const step = (delta) => setIndex((i) => (i + delta + count) % count)

  function onKeyDown(event) {
    if (event.key === 'ArrowRight') step(1)
    if (event.key === 'ArrowLeft') step(-1)
  }

  // กดพื้นหลังรอบภาพเพื่อปิด
  function onBackdropClick(event) {
    if (event.target === event.currentTarget) close()
  }

  return (
    <section className="preview" aria-labelledby="preview-title">
      <h2 id="preview-title">{t.previewTitle}</h2>
      <ul className="preview__list">
        {screenshots.map((shot, i) => (
          <li key={shot.src} className="preview__card">
            <button type="button" className="preview__open" onClick={() => open(i)}>
              <span className="phone">
                <img src={publicUrl(shot.src)} alt={t.screenAlt(caption(shot))} loading="lazy" width="720" height="1450" />
              </span>
            </button>
            <h3>{caption(shot)}</h3>
            {shot.description && <p>{localize(shot.description)}</p>}
          </li>
        ))}
      </ul>

      <dialog
        ref={dialogRef}
        className="lightbox"
        // ให้ focus อยู่ที่หน้าต่าง ไม่ใช่ปุ่มแรก (คีย์ลูกศรยังใช้ได้)
        autoFocus
        aria-label={t.screenAlt(caption(current))}
        onClick={onBackdropClick}
        onKeyDown={onKeyDown}
      >
        <figure className="lightbox__figure">
          <span className="phone phone--large">
            <img src={publicUrl(current.src)} alt={t.screenAlt(caption(current))} width="720" height="1450" />
          </span>
          <figcaption>
            <strong>{caption(current)}</strong>
            {current.description && <span>{localize(current.description)}</span>}
          </figcaption>
        </figure>

        <div className="lightbox__controls">
          <button type="button" onClick={() => step(-1)} aria-label={t.previousScreen}>
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M15 5l-7 7 7 7" />
            </svg>
          </button>
          <span className="lightbox__count">{t.count(index + 1, count)}</span>
          <button type="button" onClick={() => step(1)} aria-label={t.nextScreen}>
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M9 5l7 7-7 7" />
            </svg>
          </button>
        </div>

        <button type="button" className="lightbox__close" onClick={close} aria-label={t.close}>
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M6 6l12 12M18 6L6 18" />
          </svg>
        </button>
      </dialog>
    </section>
  )
}

export default AppPreview
