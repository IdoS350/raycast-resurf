export const unembedImages = (text: string) =>
  text.replace(/!\[/g, '[').replace(/<img\b/gi, '&lt;img')

export const escapeMarkdown = (text: string) => text.replace(/[\\`*_{}[\]()<>#+\-.!|~]/g, '\\$&')
