# Universal Agent — Device and platform plan

## Target coverage

| Platform | Planned execution method | Important limits |
|---|---|---|
| Windows | Desktop bridge, UI Automation, native app APIs | Elevated/system dialogs require explicit OS permissions |
| macOS | Desktop bridge, Accessibility and Apple Events where permitted | User must grant Accessibility / Automation permissions |
| Android | Companion app, Accessibility Service, intents and app-specific APIs | User enables service; Play policy and Android security restrictions apply |
| iOS | Companion app, Shortcuts, App Intents, URL schemes and supported APIs | iOS does not permit unrestricted cross-app UI control |
| Web | Isolated Playwright browser worker | Site permissions, MFA and anti-bot controls remain respected |

## Universal adapter contract

Each adapter should expose:
- discover capabilities and permissions;
- capture current state / screenshot;
- propose a typed action;
- require user approval for consequential actions;
- execute only allowlisted actions;
- return evidence and a structured result;
- support cancellation and emergency stop.

## Safety requirements

Never store passwords in task prompts or logs. Use OS credential stores and user-owned sessions.
Never bypass MFA, CAPTCHAs, access controls, or platform restrictions.
Do not run arbitrary shell commands from model output.
Require confirmation before sending messages, publishing, purchases, deleting or overwriting data, changing system settings, or controlling live show output.
Keep a per-device audit log and revocation mechanism.
