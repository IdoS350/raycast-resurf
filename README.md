# Resurf

Search your [Resurf](https://resurf.so) library and save to it from Raycast.

Unofficial extension, not affiliated with Resurf.

## Commands

| Command               | What it does                                                                                                              |
| --------------------- | ------------------------------------------------------------------------------------------------------------------------- |
| **Search Captures**   | Search by words or meaning, filter by Inbox, Later, Pinned, or type. Open, pin, tag, comment, archive, and copy links.    |
| **Save Link**         | Save a link (prefilled from the clipboard) with a title, tags, spaces, a comment, and a pin.                              |
| **Save Note**         | Write a Markdown note and save it.                                                                                        |
| **Quick Save**        | Save the typed text, or else the selected text, or else the clipboard. Links are saved as links, anything else as a note. |
| **Open Inbox**        | Open the Resurf Inbox.                                                                                                    |
| **Open Quick Search** | Open Resurf's Quick Search window.                                                                                        |

## Requirements

- [Resurf](https://resurf.so) for Mac.
- Saving uses `resurf://new` links and works with just the app.
- Searching and organizing use the `resurf` command-line tool bundled with the app at `/Applications/Resurf.app/Contents/Helpers/resurf`. You don't need to install it on your PATH.
- Picking Spaces when saving uses the command-line tool too. Without it, you can still save, just without choosing Spaces.

## Permissions

Resurf keeps its library inside its macOS sandbox, and macOS only lets other apps read it with permission. To search, organize, and pick Spaces when saving from Raycast, turn on Raycast in **System Settings → Privacy & Security → Full Disk Access**, then reopen Raycast. Without it, Search Captures explains the block and offers to search in Resurf instead. Saving itself doesn't need any permission.

## Preferences

- **Resurf CLI Path**: change this if Resurf isn't in `/Applications`. Leave it empty to go back to the default, `/Applications/Resurf.app/Contents/Helpers/resurf`.
- **Library**: a library ID or path, if you have more than one (see `resurf vault list`).
- **Saving**: keep Resurf in the background when saving.

Note: Resurf may not show changes made from Search Captures (pin, tags, triage) until you reopen the app. Run `resurf index rebuild` if search results look out of date.
