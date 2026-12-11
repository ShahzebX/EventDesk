import { ChevronLeft, ChevronRight } from 'lucide-react'

function getPageNumbers(currentPage, totalPages) {
  if (totalPages <= 7) {
    return Array.from({ length: totalPages }, (_, idx) => idx + 1)
  }

  const pages = [1]
  const start = Math.max(2, currentPage - 1)
  const end = Math.min(totalPages - 1, currentPage + 1)

  if (start > 2) pages.push('ellipsis-start')
  for (let page = start; page <= end; page += 1) {
    pages.push(page)
  }
  if (end < totalPages - 1) pages.push('ellipsis-end')
  pages.push(totalPages)
  return pages
}

export function Pagination({
  page = 1,
  totalPages = 1,
  total = 0,
  limit = 20,
  onPageChange,
}) {
  if (totalPages <= 1 && total <= limit) return null

  const safeTotalPages = Math.max(1, totalPages)
  const items = getPageNumbers(page, safeTotalPages)
  const startItem = total === 0 ? 0 : (page - 1) * limit + 1
  const endItem = Math.min(total, page * limit)

  return (
    <nav className="ed-pagination" aria-label="Pagination">
      <span className="ed-pagination__summary tabular">
        {total > 0
          ? `Showing ${startItem}–${endItem} of ${total}`
          : `Page ${page} of ${safeTotalPages}`}
      </span>
      <div className="ed-pagination__controls">
        <button
          type="button"
          className="ed-pagination__page"
          disabled={page <= 1}
          onClick={() => onPageChange(page - 1)}
          aria-label="Previous page"
        >
          <ChevronLeft size={16} aria-hidden="true" />
        </button>

        {items.map((item) => {
          if (typeof item === 'string') {
            return (
              <span
                key={item}
                className="ed-pagination__ellipsis"
                aria-hidden="true"
              >
                ...
              </span>
            )
          }

          const isActive = item === page
          return (
            <button
              key={item}
              type="button"
              className={`ed-pagination__page tabular ${isActive ? 'ed-pagination__page--active' : ''}`.trim()}
              aria-current={isActive ? 'page' : undefined}
              onClick={() => onPageChange(item)}
            >
              {item}
            </button>
          )
        })}

        <button
          type="button"
          className="ed-pagination__page"
          disabled={page >= safeTotalPages}
          onClick={() => onPageChange(page + 1)}
          aria-label="Next page"
        >
          <ChevronRight size={16} aria-hidden="true" />
        </button>
      </div>
    </nav>
  )
}
