# src/components/ui/sidebar/sidebar.client.ts

- SidebarState · interface · L7-L11 — interface SidebarState
- initSidebar · function · L13-L26 — function initSidebar(root: HTMLElement): () => void
- initFilter · function · L32-L67 — function initFilter(root: HTMLElement): (() => void) | null
- handleInput · function · L42-L49 — function handleInput()
- handleKeydown · function · L51-L57 — function handleKeydown(e: KeyboardEvent)
- resetFilter · function · L69-L81 — function resetFilter(root: HTMLElement): void
- applyFilter · function · L83-L107 — function applyFilter(root: HTMLElement, query: string): void
- revealAncestors · function · L109-L118 — function revealAncestors(el: HTMLElement, scope: Element): void
- openGroup · function · L120-L126 — function openGroup(group: HTMLElement): void
- initPersistence · function · L132-L182 — function initPersistence(root: HTMLElement): (() => void) | null
- readState · function · L137-L145 — function readState(): SidebarState
- save · function · L147-L151 — function save()
- handleVisibility · function · L162-L164 — function handleVisibility()
- handleScroll · function · L169-L172 — function handleScroll()
