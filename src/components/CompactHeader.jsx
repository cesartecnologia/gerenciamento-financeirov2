import React from 'react'

export default function CompactHeader({ eyebrow, title, actionLabel, onAction, secondaryLabel, onSecondary }) {
  return (
    <div className="glass compact-page-header">
      <div>
        <h1 className="compact-page-title">{title}</h1>
      </div>

      {(actionLabel || secondaryLabel) ? (
        <div className="compact-page-actions">
          {secondaryLabel ? (
            <button type="button" className="btn-pill" onClick={onSecondary}>{secondaryLabel}</button>
          ) : null}
          {actionLabel ? (
            <button type="button" className="btn-red-animated" onClick={onAction}>{actionLabel}</button>
          ) : null}
        </div>
      ) : null}
    </div>
  )
}
