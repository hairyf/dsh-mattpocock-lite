const STYLE_ID = 'dsh-mattpocock-lite/config.css'

const CSS = `
.mml-root{display:grid;gap:12px;color:var(--dsw-alias-label-primary,inherit);font-size:13px;line-height:20px}
.mml-list{display:grid;gap:0;margin:0;padding:0;list-style:none;border:.5px solid var(--dsw-alias-border-l4,rgba(127,127,127,.25));border-radius:16px;overflow:hidden}
.mml-row{display:flex;align-items:center;gap:12px;min-width:0;padding:10px 12px;border-top:.5px solid var(--dsw-alias-border-l4,rgba(127,127,127,.25))}
.mml-row:first-child{border-top:0}
.mml-sourceLink{display:inline-flex;align-items:center;justify-content:center;flex:0 0 auto;width:28px;height:28px;border-radius:8px;color:var(--dsw-alias-label-secondary,inherit);text-decoration:none}
.mml-sourceLink:hover{background:var(--dsw-alias-interactive-bg-hover,rgba(127,127,127,.08))}
.mml-sourceLink:focus-visible{outline:2px solid var(--dsw-alias-brand-primary,#4d6bfe);outline-offset:2px}
.mml-rowText{display:grid;gap:2px;min-width:0;flex:1 1 auto}
.mml-rowName{display:flex;align-items:center;gap:6px;font-weight:500;overflow-wrap:anywhere}
.mml-rowMeta{display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;line-clamp:2;overflow:hidden;color:var(--dsw-alias-label-caption,inherit);font-size:12px;line-height:18px;overflow-wrap:anywhere}
.mml-sourceMeta{display:flex;align-items:center;flex-wrap:wrap;gap:4px;color:var(--dsw-alias-label-caption,inherit);font-size:12px;line-height:18px;overflow-wrap:anywhere}
.mml-hash{font-family:var(--dsw-font-mono,ui-monospace,SFMono-Regular,Menlo,Consolas,monospace);font-size:12px;font-variant-numeric:tabular-nums}
.mml-tip,.mml-arrow,.mml-dot{color:var(--dsw-alias-label-caption,inherit);font-size:12px}
.mml-section{display:grid;gap:8px}
.mml-sectionTitle{margin:0;font-size:12px;font-weight:600;line-height:18px;color:var(--dsw-alias-label-secondary,inherit)}
.mml-error{margin:0;color:var(--dsw-alias-state-error-primary,#d63e3e);font-size:12px;line-height:18px;overflow-wrap:anywhere}
.mml-note{margin:0;color:var(--dsw-alias-label-caption,inherit);font-size:12px;line-height:18px;overflow-wrap:anywhere}
.mml-actions{display:flex;align-items:center;gap:8px;flex:0 0 auto}
.mml-conflict{color:var(--dsw-alias-state-error-primary,#d63e3e);font-size:12px;line-height:18px;white-space:nowrap}
.mml-modal-root{position:fixed;inset:0;z-index:1000;display:flex;align-items:center;justify-content:center;padding:max(24px,var(--dsh-frame-overlay-top,24px)) 24px;pointer-events:auto}
.mml-modal-mask{position:absolute;inset:0;background:var(--dsw-alias-bg-mask-1,rgba(0,0,0,.32));backdrop-filter:var(--dsw-mask-blur,blur(8px))}
.mml-modal{position:relative;z-index:1;box-sizing:border-box;display:flex;flex-direction:column;width:min(440px,100%);max-height:100%;overflow:hidden;border-radius:var(--dsw-radius-panel,16px);background:var(--dsw-alias-bg-layer-2,#fff);box-shadow:var(--dsw-elevation-prominent,0 16px 48px rgba(0,0,0,.2));color:var(--dsw-alias-label-primary,inherit);font-size:13px;line-height:20px}
.mml-modal:focus{outline:none}
.mml-modal-header{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:20px 24px 8px}
.mml-modal-title{margin:0;font-size:16px;line-height:24px;font-weight:500}
.mml-modal-close{flex:none;display:inline-flex;align-items:center;justify-content:center;width:28px;height:28px;padding:0;border:0;border-radius:var(--dsw-radius-sm,8px);background:transparent;color:var(--dsw-alias-label-secondary,inherit);font:inherit;font-size:18px;line-height:1;cursor:pointer}
.mml-modal-close:hover:not(:disabled){background:var(--dsw-alias-interactive-bg-hover,rgba(127,127,127,.08))}
.mml-modal-close:disabled{opacity:.5;cursor:default}
.mml-modal-close:focus-visible{outline:2px solid var(--dsw-alias-brand-primary,#4d6bfe);outline-offset:2px}
.mml-modal-body{display:grid;gap:10px;min-height:0;padding:8px 24px 20px;overflow:auto;font-size:14px;line-height:22px}
.mml-modal-body p{margin:0}
.mml-modal-names{display:flex;flex-wrap:wrap;gap:6px;max-height:160px;margin:0;padding:0;overflow:auto;list-style:none}
.mml-modal-names li{padding:2px 8px;border-radius:999px;background:var(--dsw-alias-bg-layer-1,rgba(127,127,127,.08));color:var(--dsw-alias-label-secondary,inherit);font-family:var(--dsw-font-mono,ui-monospace,SFMono-Regular,Menlo,Consolas,monospace);font-size:12px;line-height:20px}
.mml-modal-footer{display:flex;justify-content:flex-end;gap:8px;padding:0 24px 24px}
.mml-button{display:inline-flex;align-items:center;justify-content:center;flex:0 0 auto;height:28px;padding:0 10px;border:.5px solid transparent;border-radius:8px;color:var(--dsw-alias-label-primary,inherit);background:0 0;font:inherit;font-size:12px;line-height:18px;cursor:pointer}
.mml-button-outline{border-color:var(--dsw-alias-border-l4,rgba(127,127,127,.3))}
.mml-button:hover:not(:disabled){background:var(--dsw-alias-interactive-bg-hover,rgba(127,127,127,.08))}
.mml-button-primary{background:var(--dsw-alias-brand-primary,#4d6bfe);color:var(--dsw-alias-label-primary-foreground,#fff)}
.mml-button-primary:hover:not(:disabled){background:var(--dsw-alias-brand-primary,#4d6bfe);filter:brightness(1.05)}
.mml-button:disabled{opacity:.5;cursor:default}
.mml-button:focus-visible{outline:2px solid var(--dsw-alias-brand-primary,#4d6bfe);outline-offset:2px}
.mml-switch{box-sizing:border-box;position:relative;flex:0 0 auto;width:36px;height:20px;padding:2px;border:0;border-radius:10px;background:var(--dsw-alias-border-l3,rgba(127,127,127,.4));cursor:pointer}
.mml-switch[aria-checked=true]{background:var(--dsw-alias-brand-primary,#4d6bfe)}
.mml-switch:disabled{opacity:.5;cursor:default}
.mml-switch:focus-visible{outline:2px solid var(--dsw-alias-brand-primary,#4d6bfe);outline-offset:2px}
.mml-switch-thumb{display:block;width:16px;height:16px;border-radius:50%;background:var(--dsw-alias-label-primary-foreground,#fff);transition:transform .12s ease}
.mml-switch[aria-checked=true] .mml-switch-thumb{transform:translate(16px)}
@media (prefers-reduced-motion:reduce){.mml-switch-thumb{transition:none}}
`

export function mountStyles(): () => void {
  if (typeof document === 'undefined')
    return () => {}
  if (document.querySelector(`style[data-plugin-css="${STYLE_ID}"]`) !== null)
    return () => {}
  const tag = document.createElement('style')
  tag.dataset.plugin = 'dsh-mattpocock-lite'
  tag.dataset.pluginCss = STYLE_ID
  tag.textContent = CSS
  document.head.append(tag)
  return () => tag.remove()
}
