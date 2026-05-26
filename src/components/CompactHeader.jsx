import React from 'react'

export default function CompactHeader({
  eyebrow,
  title,
  actionLabel,
  onAction,
  secondaryLabel,
  secondaryIcon,
  secondaryAriaLabel,
  secondaryTitle,
  secondaryActive = false,
  onSecondary,
}) {
  return (
    <div className="glass compact-page-header">
      <div>
        <h1 className="compact-page-title">{title}</h1>
      </div>

      {(actionLabel || secondaryLabel || secondaryIcon) ? (
        <div className="compact-page-actions">
          {(secondaryLabel || secondaryIcon) ? (
            <button
              type="button"
              className={`btn-pill ${secondaryIcon && !secondaryLabel ? 'btn-icon-pill' : ''} ${secondaryActive ? 'btn-pill-active' : ''}`}
              aria-label={secondaryAriaLabel || secondaryLabel}
              aria-pressed={secondaryActive}
              title={secondaryTitle || secondaryAriaLabel || secondaryLabel}
              onClick={onSecondary}
            >
              {secondaryIcon}
              {secondaryLabel ? <span>{secondaryLabel}</span> : null}
            </button>
          ) : null}
          {actionLabel ? (
            <button type="button" className="btn-red-animated" onClick={onAction}>{actionLabel}</button>
          ) : null}
        </div>
      ) : null}
    </div>
  )
}
