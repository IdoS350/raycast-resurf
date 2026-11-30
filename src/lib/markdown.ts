export const unembedImages = (text: string) =>
  text.replace(/!\[/g, '[').replace(/<img\b/gi, '&lt;img')

const normalize = (text: string) => text.replace(/\s+/g, ' ').trim().toLowerCase()

export function stripLeadingTitle(text: string, title: string) {
  const heading = /^\s*#{1,6}[ \t]+(.*?)[ \t#]*(?:\r?\n|$)/.exec(text)
  return heading && normalize(heading[1]) === normalize(title)
    ? text.slice(heading[0].length).trimStart()
    : text
}

export const escapeMarkdown = (text: string) => text.replace(/[\\`*_{}[\]()<>#+\-.!|~]/g, '\\$&')
