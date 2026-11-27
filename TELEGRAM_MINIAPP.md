# Telegram Mini App setup

This project is deployed as a Telegram Mini App using GitHub Pages.

## 1. Publish
Enable GitHub Pages via Actions if requested by GitHub. The workflow `.github/workflows/pages.yml` builds and deploys the app.

## 2. Get the URL
After the workflow succeeds, open **Settings → Pages** or the workflow deployment and copy the Pages URL.

## 3. Add a button to your bot
In BotFather, configure the bot's menu button to open the Pages URL as a Web App, or use an inline keyboard button with Web App URL.

Example Bot API inline keyboard:
```json
{
  "inline_keyboard": [[
    {"text": "Open ChesStars", "web_app": {"url": "https://YOUR-USERNAME.github.io/Copy/"}}
  ]]
}
```

The URL must be HTTPS. Never put your bot token into this repository.
