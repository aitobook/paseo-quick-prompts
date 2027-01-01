# Quick Prompts (`quick-prompts`)

A [Paseo](https://paseo.sh) plugin that adds a **Quick Prompts** pill above the agent composer for one-click sending of customizable quick replies.

## Features

- **Composer Pill**: Adds a quick-reply pill above the agent composer.
- **One-Click Send**: Queues the selected prompt to the active agent (`activeTurnBehavior: "queue"`) without interrupting a running turn.
- **Title & Content Separation**: Supports `Title | Content` (and `\n` for multi-line prompts) so long prompts stay clean in the menu.
- **History Navigation (`@history`)**: Include `@history` in your list to show Up/Down buttons that cycle through previously sent prompts in the composer.
- **Model Mode Switch**: Optionally switch back to the agent's last used model before sending.
- **Auto-Save Settings**: Edit in **Settings > Plugins > Quick Prompts** with instant auto-save and multi-language support (`en`, `zh-CN`).

## Installation

```bash
paseo plugin install github:aitobook/paseo-quick-prompts
```

## Development

```bash
npm install
npm run typecheck
```
