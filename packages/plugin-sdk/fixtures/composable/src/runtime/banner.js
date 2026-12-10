export function render({ title }) {
  const text = String(title).replace(/[&<>]/g, (character) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
  })[character])
  return `<section>${text}</section>`
}
