# Quick Prompts (`quick-prompts`)

A [Paseo](https://paseo.sh) plugin that adds a **Quick Prompts** pill above the agent composer for one-click sending of customizable quick replies.

## Features

- **Composer Pill**: Adds a quick-reply pill above the agent composer.
- **One-Click Send**: Queues the selected prompt to the active agent (`activeTurnBehavior: "queue"`) without interrupting a running turn.
- **Fixed Continue Button**: Always includes a "继续" (Continue) action at the bottom of the popover.
- **Customizable List**: Edit up to 8 prompts (newline or comma separated) in **Settings > Plugins > Quick Prompts**.

## Installation

```bash
paseo plugin install github:aitobook/paseo-quick-prompts
```

## Development

```bash
npm install
npm run typecheck
```
