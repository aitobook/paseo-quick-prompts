Quick Prompts adds a composer pill above the agent input box to send frequently used prompts with one click.

Clicking the pill opens a popover listing your custom quick prompts with a primary Continue button at the bottom. Selecting any item immediately queues and sends that message to the active agent without interrupting an ongoing turn.

## Setup

Requires Paseo 0.23.2 or later. No external accounts, tokens, or third-party tools are needed.

## Settings and data

Open Settings > Plugins > Quick Prompts (or click the gear icon in the popover) to customize your prompt list. Changes are saved automatically.

- One entry per line. Use `Title | Content` to show a short title in the menu while sending a longer prompt.
- Use `\n` inside the content to represent line breaks when sending.
- Prefix a line with `#` or `//` to hide it without deleting it.
- Include `@history` on its own line to show the Up and Down buttons in the popover for cycling through the agent's previously sent prompts in the composer.
- Toggle "Use last used model when sending" to automatically switch back to the agent's last used model before sending a quick reply.

Settings are stored per host using Paseo's built-in settings storage. No data is sent outside your Paseo daemon and the active agent.
