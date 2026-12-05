// Aplica variables del tema directamente en el documento (vista previa en vivo).
// Los estilos en línea de <html> tienen prioridad sobre el <style> que inyecta
// el layout, y al quitarlos se vuelve a los valores guardados.

export function applyThemeVariables(
  vars: Record<string, string>,
  target: HTMLElement = document.documentElement,
): void {
  for (const [name, value] of Object.entries(vars)) {
    target.style.setProperty(name, value);
  }
}

export function clearThemeVariables(
  names: Iterable<string>,
  target: HTMLElement = document.documentElement,
): void {
  for (const name of names) {
    target.style.removeProperty(name);
  }
}
