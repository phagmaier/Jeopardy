# Hosting online games

How to put the game on the internet, and how to run a game there. The local game (`pnpm start`) needs none of this.

## Put it online

You need a free Cloudflare account. Everything here fits its free plan, where passing a limit causes errors rather than charges.

1. Sign in: `pnpm exec cf auth login`
2. Choose a host password. Anyone who has it can host, take over a running game and see its answers, so use a few unrelated words. Avoid `$` and quotes.
3. Save it in `online/host.local`, which git ignores:

   ```
   HOST_PASSWORD="your password here"
   ```

4. Deploy: `pnpm deploy:online --secrets-file host.local`

The last command prints the address, which ends in `workers.dev`. Cloudflare keeps the password after that, so you can delete `online/host.local`.

- **After changing the game,** run `pnpm deploy:online`. Do it between games: a game in progress normally carries on, but if the rules changed so much that it can't be read, everyone goes back to the lobby and the scores are lost.
- **To change the password,** repeat steps 3 and 4.
- **To check without publishing,** run `pnpm deploy:online --dry-run`.

## Host a game

1. Open the site on the laptop, choose **Host a game**, enter the password and pick a game.
2. Share the code, the link or the QR code. **Open board window** gives you a window for the TV. On another computer, open the link and choose **Show only the board**.
3. Add a name for anyone who has no device, select the star beside whoever starts, and start the game.
4. For each clue: open it and read it aloud. If you're playing too, the player whose turn it is can open it from their own device. The buzzers open and the countdown of 10 seconds, or 15 with Family rules, starts straight away, or 3 seconds later if you're playing too or have turned on **Reading time**.

## When something goes wrong

| Problem | What to do |
| --- | --- |
| A phone loses its connection or is refreshed | Nothing. It comes back under the same name. The host sees it as disconnected within about 15 seconds |
| A player changes phone or browser | They open the link and choose their name. If the name already has a device, the host lets the new one in |
| The host's laptop is refreshed or restarted | Open the same link in the same browser |
| The host's laptop is gone | On another device, open the link, choose **Take over as host** and enter the password. If that device was playing, its name stays in the game without a device |
| "Too many tries" | Wait a minute. Password tries are limited to 10 a minute from one network, and the right password counts too |
| "Too many devices have joined" | A room holds 40 devices. Refuse any that are waiting, or go back to the lobby and remove a name |

A room is deleted 24 hours after anyone last used it.
