import * as Sentry from '@sentry/react'

// Browser translators (Chrome Translate, Edge, etc.) replace React's text nodes with
// <font><font>…</font></font> wrappers. When React later inserts before, or removes, a node the
// translator has moved, the DOM throws NotFoundError and the page crashes (incidents #191, #202).
// This is the workaround from https://github.com/facebook/react/issues/11538: make the two DOM
// calls React relies on tolerant of nodes that are no longer where React left them.
//
// We keep browser translation usable rather than opting out with translate="no", because some
// text has no i18next path (for example the API choices vocabulary). See table.js for the few
// places that do opt out.

const GUARD_FLAG = '__mermaidBrowserTranslationGuardInstalled'

const reportGuardActivated = (method) => {
  Sentry.addBreadcrumb({
    category: 'dom-guard',
    level: 'warning',
    message: `Browser translation guard stopped a NotFoundError in Node.${method}`,
  })
}

export const guardDomMutationsAgainstBrowserTranslation = () => {
  if (typeof Node !== 'function' || !Node.prototype || Node.prototype[GUARD_FLAG]) {
    return
  }

  const originalInsertBefore = Node.prototype.insertBefore
  const originalRemoveChild = Node.prototype.removeChild

  Node.prototype.insertBefore = function insertBefore(newNode, referenceNode) {
    if (referenceNode && referenceNode.parentNode !== this) {
      reportGuardActivated('insertBefore')

      return this.appendChild(newNode)
    }

    return originalInsertBefore.call(this, newNode, referenceNode)
  }

  Node.prototype.removeChild = function removeChild(child) {
    if (child.parentNode !== this) {
      reportGuardActivated('removeChild')

      return child
    }

    return originalRemoveChild.call(this, child)
  }

  Object.defineProperty(Node.prototype, GUARD_FLAG, { value: true })
}
