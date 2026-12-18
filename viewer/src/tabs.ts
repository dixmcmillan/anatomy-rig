/** Keep one Tab stop per list. Arrow keys activate the same controls as a click. */
export function bindTabs(...tabs: HTMLButtonElement[]) {
  tabs.forEach((tab, index) => {
    tab.addEventListener("keydown", (event) => {
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      let next: number;
      switch (event.key) {
        case "ArrowLeft": next = (index + tabs.length - 1) % tabs.length; break;
        case "ArrowRight": next = (index + 1) % tabs.length; break;
        case "Home": next = 0; break;
        case "End": next = tabs.length - 1; break;
        default: return;
      }
      event.preventDefault();
      tabs[next].focus();
      tabs[next].click();
    });
  });

  function select(active: HTMLButtonElement) {
    for (const tab of tabs) {
      tab.tabIndex = tab === active ? 0 : -1;
      tab.classList.toggle("active", tab === active);
      tab.setAttribute("aria-selected", String(tab === active));
    }
  }
  select(tabs[0]);
  return select;
}
